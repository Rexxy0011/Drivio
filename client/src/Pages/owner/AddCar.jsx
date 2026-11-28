import React from "react";
import { useState } from "react";
import Title from "../../components/owner/Title";
import { assets } from "../../assets/assets";
import { carBrands } from "../../assets/carBrands";
import { countries, countryList } from "../../assets/countries";
import { useAppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const DESCRIPTION_MIN = 40;
const MAX_IMAGES = 6;
const MAX_IMAGE_WIDTH = 1280;
const brandList = Object.keys(carBrands);

const compressImage = (file) =>
  new Promise((resolve) => {
    if (!file.type.startsWith("image/") || file.size < 400 * 1024) {
      return resolve(file);
    }
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, MAX_IMAGE_WIDTH / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(file);
          const name = file.name.replace(/\.[^.]+$/, ".jpg");
          resolve(new File([blob], name, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.8
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });

const AddCar = () => {
  const { axios, currency } = useAppContext();

  const [images, setImages] = useState([]);
  const [registration, setRegistration] = useState(null);
  const [insurance, setInsurance] = useState(null);

  const handleAddImages = (e) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;
    setImages((prev) => {
      const remaining = MAX_IMAGES - prev.length;
      if (remaining <= 0) {
        toast.error(`You can upload up to ${MAX_IMAGES} photos`);
        return prev;
      }
      if (selected.length > remaining) {
        toast(`Only the first ${remaining} photo(s) were added (max ${MAX_IMAGES})`);
      }
      const next = selected.slice(0, remaining).map((file) => ({
        file,
        preview: URL.createObjectURL(file),
      }));
      return [...prev, ...next];
    });
    e.target.value = "";
  };

  const handleRemoveImage = (index) => {
    setImages((prev) => {
      const removed = prev[index];
      if (removed?.preview) URL.revokeObjectURL(removed.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSetCover = (index) => {
    if (index === 0) return;
    setImages((prev) => {
      const copy = [...prev];
      const [chosen] = copy.splice(index, 1);
      return [chosen, ...copy];
    });
  };
  const [car, setCar] = useState({
    brand: "",
    model: "",
    year: "",
    pricePerDay: "",
    category: "",
    transmission: "",
    fuel_type: "",
    seating_capacity: "",
    country: "",
    location: "",
    description: "",
    contact: { phone: "", address: "" },
  });

  const [isLoading, setIsLoading] = useState(false);

  const onSubmitHandler = async (e) => {
    e.preventDefault();

    if (isLoading) return null;

    const required = [
      ["brand", "brand"],
      ["model", "model"],
      ["year", "year"],
      ["pricePerDay", "price per day"],
      ["category", "category"],
      ["transmission", "transmission"],
      ["fuel_type", "fuel type"],
      ["seating_capacity", "seating capacity"],
      ["country", "country"],
      ["location", "city"],
    ];
    for (const [key, label] of required) {
      if (car[key] === "" || car[key] === undefined || car[key] === null) {
        toast.error(`Please fill in ${label}`);
        return;
      }
    }

    if (!car.contact.phone.trim() || !car.contact.address.trim()) {
      toast.error("Please fill in contact phone and street address");
      return;
    }

    if (Number(car.year) <= 0 || Number(car.pricePerDay) <= 0 || Number(car.seating_capacity) <= 0) {
      toast.error("Year, price, and seating must be positive numbers");
      return;
    }

    if (car.description.trim().length < DESCRIPTION_MIN) {
      toast.error(`Description must be at least ${DESCRIPTION_MIN} characters`);
      return;
    }

    if (images.length === 0 || !registration || !insurance) {
      toast.error("Upload at least one car photo, registration, and insurance");
      return;
    }

    setIsLoading(true);
    try {
      const formData = new FormData();
      const compressedImages = await Promise.all(
        images.map(({ file }) => compressImage(file))
      );
      compressedImages.forEach((file) => formData.append("images", file));
      formData.append("registration", await compressImage(registration));
      formData.append("insurance", await compressImage(insurance));
      formData.append("carData", JSON.stringify(car));

      const { data } = await axios.post("/api/owner/add-car", formData);
      if (data.success) {
        toast.success(data.message);
        images.forEach(({ preview }) => URL.revokeObjectURL(preview));
        setImages([]);
        setRegistration(null);
        setInsurance(null);
        setCar({
          brand: "",
          model: "",
          year: "",
          pricePerDay: "",
          category: "",
          transmission: "",
          fuel_type: "",
          seating_capacity: "",
          country: "",
          location: "",
          description: "",
          contact: { phone: "", address: "" },
        });
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      console.error(error);
      toast.error(error?.response?.data?.message || error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="px-4 py-10 md:px-10 flex-1">
      <Title
        title="Add New Car"
        subTitle="fill in details to list a new car for booking, including pricing, availability, and car specs"
      />

      <form
        onSubmit={onSubmitHandler}
        className="flex flex-col gap-5 text-gray-500 text-sm mt-6 max-w-xl"
      >
        <div className="flex flex-col gap-3 w-full">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-gray-700">
              Car photos ({images.length}/{MAX_IMAGES})
            </p>
            <p className="text-xs text-gray-400">
              First photo is the cover image
            </p>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {images.map((item, idx) => (
              <div
                key={item.preview}
                className="relative group rounded-lg overflow-hidden border border-borderColor h-24 bg-light"
              >
                <img
                  src={item.preview}
                  alt={`Car photo ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                {idx === 0 ? (
                  <span className="absolute bottom-1 left-1 bg-primary text-white text-[10px] px-1.5 py-0.5 rounded">
                    Cover
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSetCover(idx)}
                    className="absolute bottom-1 left-1 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition cursor-pointer"
                  >
                    Set cover
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveImage(idx)}
                  aria-label="Remove photo"
                  className="absolute top-1 right-1 bg-black/70 hover:bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs leading-none cursor-pointer"
                >
                  ×
                </button>
              </div>
            ))}

            {images.length < MAX_IMAGES && (
              <label
                htmlFor="car-images"
                className="h-24 rounded-lg border border-dashed border-borderColor hover:border-primary flex flex-col items-center justify-center gap-1 cursor-pointer bg-light/50 transition"
              >
                <img
                  src={assets.upload_icon}
                  className="h-8 opacity-80"
                  alt="upload"
                />
                <span className="text-xs text-gray-500">
                  {images.length === 0 ? "Add photos" : "Add more"}
                </span>
                <input
                  type="file"
                  id="car-images"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={handleAddImages}
                />
              </label>
            )}
          </div>
        </div>

        {/* car brand & model */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col w-full">
            <label>Brand</label>
            <select
              required
              className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none bg-transparent"
              value={car.brand}
              onChange={(e) =>
                setCar({ ...car, brand: e.target.value, model: "" })
              }
            >
              <option value="">Select a brand</option>
              {brandList.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col w-full">
            <label>Model</label>
            <select
              required
              disabled={!car.brand}
              className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none bg-transparent disabled:opacity-60"
              value={car.model}
              onChange={(e) => setCar({ ...car, model: e.target.value })}
            >
              <option value="">
                {car.brand ? "Select a model" : "Pick a brand first"}
              </option>
              {car.brand &&
                carBrands[car.brand].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* car year , price , category */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          <div className="flex flex-col w-full">
            <label>Year</label>
            <input
              type="number"
              placeholder="e.g. 2022"
              required
              className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none"
              value={car.year}
              onChange={(e) =>
                setCar({
                  ...car,
                  year: e.target.value === "" ? "" : Number(e.target.value),
                })
              }
            />
          </div>

          <div className="flex flex-col w-full">
            <label>Price Per Day({currency})</label>
            <input
              type="number"
              placeholder="e.g. 150000"
              required
              className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none"
              value={car.pricePerDay}
              onChange={(e) =>
                setCar({
                  ...car,
                  pricePerDay:
                    e.target.value === "" ? "" : Number(e.target.value),
                })
              }
            />
          </div>

          <div className="flex flex-col w-full">
            <label>Category</label>
            <select
              required
              className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none bg-transparent"
              value={car.category}
              onChange={(e) => setCar({ ...car, category: e.target.value })}
            >
              <option value="">Select category</option>
              <option value="Sedan">Sedan</option>
              <option value="SUV">SUV</option>
              <option value="Truck">Truck</option>
              <option value="Coupe">Coupe</option>
              <option value="Hatchback">Hatchback</option>
              <option value="Van">Van</option>
            </select>
          </div>
        </div>

        {/* car Transmission, Fuel Type, Seating Capacity  */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          <div className="flex flex-col w-full">
            <label>Category</label>
            <select
              required
              className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none bg-transparent"
              value={car.transmission}
              onChange={(e) => setCar({ ...car, transmission: e.target.value })}
            >
              <option value="">Select a transmission</option>
              <option value="Automatic">Automatic</option>
              <option value="Manual">Manual</option>
            </select>
          </div>

          <div className="flex flex-col w-full">
            <label>Category</label>
            <select
              required
              className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none bg-transparent"
              value={car.fuel_type}
              onChange={(e) => setCar({ ...car, fuel_type: e.target.value })}
            >
              <option value="">Select a fuel type</option>
              <option value="Gas">Gas</option>
              <option value="Diesel">Diesel</option>
              <option value="petrol">petrol</option>
              <option value="electric">Electric</option>
            </select>
          </div>

          <div className="flex flex-col w-full">
            <label>Seating Capacity</label>
            <input
              type="number"
              placeholder="4"
              required
              className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none"
              value={car.seating_capacity}
              onChange={(e) =>
                setCar({
                  ...car,
                  seating_capacity:
                    e.target.value === "" ? "" : Number(e.target.value),
                })
              }
            />
          </div>
        </div>

        {/* country & city */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col w-full">
            <label>Country</label>
            <select
              required
              className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none bg-transparent"
              value={car.country}
              onChange={(e) =>
                setCar({ ...car, country: e.target.value, location: "" })
              }
            >
              <option value="">Select a country</option>
              {countryList.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col w-full">
            <label>City</label>
            <select
              required
              disabled={!car.country}
              className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none bg-transparent disabled:opacity-60"
              value={car.location}
              onChange={(e) => setCar({ ...car, location: e.target.value })}
            >
              <option value="">
                {car.country ? "Select a city" : "Pick a country first"}
              </option>
              {car.country &&
                countries[car.country].map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Host contact */}
        <div className="flex flex-col gap-4 pt-2 border-t border-borderColor/60">
          <div>
            <p className="text-gray-700 font-medium">Host contact</p>
            <p className="text-xs text-gray-500 mt-1">
              Renters see this once they book — make sure you pick up.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col w-full">
              <label>Contact phone</label>
              <input
                type="tel"
                required
                placeholder="e.g. +234 803 123 4567"
                value={car.contact.phone}
                onChange={(e) =>
                  setCar({
                    ...car,
                    contact: { ...car.contact, phone: e.target.value },
                  })
                }
                className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none"
              />
            </div>

            <div className="flex flex-col w-full">
              <label>Street address</label>
              <input
                type="text"
                required
                placeholder="e.g. 15 Admiralty Way, Lekki Phase 1"
                value={car.contact.address}
                onChange={(e) =>
                  setCar({
                    ...car,
                    contact: { ...car.contact, address: e.target.value },
                  })
                }
                className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none"
              />
            </div>
          </div>
        </div>

        {/* Car Description */}
        <div className="flex flex-col w-full">
          <label>Description</label>
          <textarea
            rows={5}
            placeholder="Describe condition, comfort, features, mileage…"
            required
            minLength={DESCRIPTION_MIN}
            className="px-3 py-2 mt-1 border border-borderColor rounded-md outline-none"
            value={car.description}
            onChange={(e) => setCar({ ...car, description: e.target.value })}
          />
          <p
            className={`text-xs mt-1 ${
              car.description.trim().length >= DESCRIPTION_MIN
                ? "text-gray-400"
                : "text-amber-500"
            }`}
          >
            {car.description.trim().length}/{DESCRIPTION_MIN} characters minimum
          </p>
        </div>

        <div className="flex flex-col gap-4 pt-2 border-t border-borderColor/60">
          <div>
            <p className="text-gray-700 font-medium">Required documents</p>
            <p className="text-xs text-gray-500 mt-1">
              Both are reviewed by an admin before your listing goes live. PDF or image is fine.
            </p>
          </div>

          <div className="flex flex-col w-full">
            <label htmlFor="registration-file">Vehicle registration</label>
            <input
              id="registration-file"
              type="file"
              accept="image/*,application/pdf"
              required
              onChange={(e) => setRegistration(e.target.files[0] || null)}
              className="mt-1 text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-primary hover:file:bg-primary/15"
            />
            {registration && (
              <p className="text-xs text-gray-500 mt-1 truncate">{registration.name}</p>
            )}
          </div>

          <div className="flex flex-col w-full">
            <label htmlFor="insurance-file">Proof of insurance</label>
            <input
              id="insurance-file"
              type="file"
              accept="image/*,application/pdf"
              required
              onChange={(e) => setInsurance(e.target.files[0] || null)}
              className="mt-1 text-sm text-gray-500 file:mr-3 file:rounded-md file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-primary hover:file:bg-primary/15"
            />
            {insurance && (
              <p className="text-xs text-gray-500 mt-1 truncate">{insurance.name}</p>
            )}
          </div>
        </div>

        <button className="flex items-center gap-2 px-4 py-2.5 mt-4 bg-primary text-white rounded-md font-medium w-max cursor-pointer">
          <img src={assets.tick_icon} alt="" />
          {isLoading ? "submitting.." : "Submit for review"}
        </button>
      </form>
    </div>
  );
};

export default AddCar;
